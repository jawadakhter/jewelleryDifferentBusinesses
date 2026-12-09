<?php

namespace App\Providers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Outside production, loading a relation row by row inside a list (an "N+1" query
        // problem that slows pages down as data grows) throws an error, so it gets fixed.
        Model::preventLazyLoading(! $this->app->isProduction());
    }
}
