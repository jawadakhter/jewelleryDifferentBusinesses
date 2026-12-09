<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PersonController;
use App\Http\Controllers\Api\PropertyController;
use App\Http\Controllers\Api\PropertyPartnerController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard', DashboardController::class);

    // Properties (plots, houses, shops)
    Route::apiResource('properties', PropertyController::class);

    // Partners of a property and their payments
    Route::post('/properties/{property}/partners', [PropertyPartnerController::class, 'store']);
    Route::post('/properties/{property}/split-equally', [PropertyPartnerController::class, 'splitEqually']);
    Route::put('/partners/{partner}', [PropertyPartnerController::class, 'update']);
    Route::delete('/partners/{partner}', [PropertyPartnerController::class, 'destroy']);
    Route::post('/partners/{partner}/payments', [PaymentController::class, 'store']);
    Route::delete('/payments/{payment}', [PaymentController::class, 'destroy']);

    // People who put money in
    Route::apiResource('people', PersonController::class);
});
