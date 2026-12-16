<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A plot, house or shop bought together by several people.
     * Amounts are whole rupees.
     */
    public function up(): void
    {
        Schema::create('properties', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20)->index(); // plot, house, shop
            $table->string('title');
            $table->string('location')->nullable();
            $table->string('size', 100)->nullable(); // e.g. "120 sq yd"
            $table->unsignedBigInteger('total_price');
            $table->date('purchase_date')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('properties');
    }
};
