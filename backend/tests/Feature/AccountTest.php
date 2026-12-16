<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    private function login(User $user, string $password): string
    {
        return $this->postJson('/api/login', ['email' => $user->email, 'password' => $password])->json('token');
    }

    public function test_password_can_be_changed_and_other_devices_are_logged_out(): void
    {
        $user = User::factory()->create(['password' => 'old-password1']);
        $thisDevice = $this->login($user, 'old-password1');
        $this->login($user, 'old-password1'); // another device

        $this->withToken($thisDevice)->putJson('/api/user/password', [
            'current_password' => 'old-password1',
            'password' => 'new-password1',
            'password_confirmation' => 'new-password1',
        ])->assertOk();

        // Only this device's token is left.
        $this->assertDatabaseCount('personal_access_tokens', 1);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => (int) explode('|', $thisDevice)[0]]);

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'old-password1'])->assertStatus(422);
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'new-password1'])->assertOk();
    }

    public function test_password_change_checks_what_was_typed(): void
    {
        $user = User::factory()->create(['password' => 'old-password1']);
        $token = $this->login($user, 'old-password1');

        $this->withToken($token)->putJson('/api/user/password', [
            'current_password' => 'wrong-password',
            'password' => 'new-password1',
            'password_confirmation' => 'new-password1',
        ])->assertStatus(422)->assertJsonValidationErrors(['current_password' => 'This is not your current password.']);

        $this->withToken($token)->putJson('/api/user/password', [
            'current_password' => 'old-password1',
            'password' => 'new-password1',
            'password_confirmation' => 'new-password2',
        ])->assertStatus(422)->assertJsonValidationErrors(['password_confirmation' => 'The two new passwords are not the same.']);

        $this->withToken($token)->putJson('/api/user/password', [
            'current_password' => 'old-password1',
            'password' => 'short',
            'password_confirmation' => 'short',
        ])->assertStatus(422)->assertJsonValidationErrors('password');

        $this->withToken($token)->putJson('/api/user/password', [
            'current_password' => 'old-password1',
            'password' => 'old-password1',
            'password_confirmation' => 'old-password1',
        ])->assertStatus(422)->assertJsonValidationErrors(['password' => 'The new password must be different from the current one.']);

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'old-password1'])->assertOk();
    }

    public function test_name_can_be_changed_and_a_new_email_needs_the_password(): void
    {
        $user = User::factory()->create(['email' => 'owner@example.com', 'password' => 'secret-123']);
        User::factory()->create(['email' => 'taken@example.com']);
        $token = $this->login($user, 'secret-123');

        $this->withToken($token)->putJson('/api/user', ['name' => 'Asif Khan', 'email' => 'owner@example.com'])
            ->assertOk()
            ->assertJsonPath('name', 'Asif Khan');

        $this->withToken($token)->putJson('/api/user', ['name' => 'Asif Khan', 'email' => 'new@example.com'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');

        $this->withToken($token)->putJson('/api/user', [
            'name' => 'Asif Khan',
            'email' => 'taken@example.com',
            'current_password' => 'secret-123',
        ])->assertStatus(422)->assertJsonValidationErrors(['email' => 'Another login already uses this email.']);

        $this->withToken($token)->putJson('/api/user', [
            'name' => 'Asif Khan',
            'email' => ' New@Example.com ',
            'current_password' => 'secret-123',
        ])->assertOk()->assertJsonPath('email', 'new@example.com');

        $this->postJson('/api/login', ['email' => 'new@example.com', 'password' => 'secret-123'])->assertOk();
    }

    public function test_account_routes_need_a_token(): void
    {
        $this->putJson('/api/user', ['name' => 'X'])->assertUnauthorized();
        $this->putJson('/api/user/password', [])->assertUnauthorized();
    }
}
