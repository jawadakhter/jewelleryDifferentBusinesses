<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * The signed-in user's own name, login email and password.
 */
class AccountController extends Controller
{
    /**
     * Change the name or the login email. A new email needs the current password, so
     * someone at an unlocked computer cannot take over the login.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);
        $emailChanges = $request->input('email') !== strtolower($user->email);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user)],
            'current_password' => [Rule::requiredIf($emailChanges), 'nullable', 'string', 'current_password:sanctum'],
        ], [
            'email.unique' => 'Another login already uses this email.',
            'current_password.required' => 'Type your current password to change the email you log in with.',
            'current_password.current_password' => 'This is not your current password.',
        ]);

        $user->update(['name' => trim($data['name']), 'email' => $data['email']]);

        return response()->json($user);
    }

    /**
     * Change the password. Every other device that is logged in is logged out; this
     * one stays logged in.
     */
    public function password(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'current_password' => ['required', 'string', 'current_password:sanctum'],
            'password' => ['required', 'string', Password::min(8), 'max:100', 'different:current_password'],
            'password_confirmation' => ['required', 'string', 'same:password'],
        ], [
            'current_password.current_password' => 'This is not your current password.',
            'password.different' => 'The new password must be different from the current one.',
            'password_confirmation.required' => 'Type the new password a second time.',
            'password_confirmation.same' => 'The two new passwords are not the same.',
        ], [
            'password' => 'new password',
        ]);

        $user->update(['password' => $request->input('password')]); // hashed by the model

        $current = $user->currentAccessToken();
        $user->tokens()
            ->when($current instanceof PersonalAccessToken, fn ($query) => $query->whereKeyNot($current->getKey()))
            ->delete();

        return response()->json(['message' => 'Password changed.']);
    }
}
