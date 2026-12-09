<?php

namespace Tests\Feature;

use Tests\TestCase;

class CorsTest extends TestCase
{
    public function test_browsers_may_remember_the_cors_answer_for_two_hours(): void
    {
        // The "may I call this API?" check a browser sends before a request with a login token.
        $this->call('OPTIONS', '/api/user', server: [
            'HTTP_ORIGIN' => config('cors.allowed_origins')[0],
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization',
        ])
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', config('cors.allowed_origins')[0])
            ->assertHeader('Access-Control-Max-Age', '7200');
    }
}
