<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Who is part of a property and how much they agreed to put in.
     */
    public function up(): void
    {
        Schema::create('property_partners', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            // A person who is still a partner somewhere cannot be deleted.
            $table->foreignId('person_id')->constrained('people')->restrictOnDelete();
            $table->unsignedBigInteger('share_amount')->default(0);
            $table->timestamps();

            $table->unique(['property_id', 'person_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('property_partners');
    }
};
