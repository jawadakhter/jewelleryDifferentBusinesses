<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A property that was sold: one of ours (with its partners), or someone else's that we
     * only sold for them and took commission on. Amounts are whole rupees.
     */
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            // One of our properties. Empty when it was someone else's property. A property
            // can be sold only once, and deleting it deletes its sale.
            $table->foreignId('property_id')->nullable()->unique()->constrained()->cascadeOnDelete();

            // Only for someone else's property: what it was and who owned it.
            $table->string('property_type', 20)->nullable();
            $table->string('property_title')->nullable();
            $table->string('property_location')->nullable();
            $table->string('property_size', 100)->nullable();
            $table->string('owner_name')->nullable();
            $table->string('owner_phone', 30)->nullable();
            $table->string('owner_cnic', 15)->nullable();

            $table->date('sold_on')->index();
            $table->unsignedBigInteger('sale_price');
            $table->string('buyer_name');
            $table->string('buyer_phone', 30)->nullable();
            $table->string('buyer_cnic', 15)->nullable();

            // Commission we took: from the seller's side (out of the sale price) and from
            // the buyer (on top of the price).
            $table->unsignedBigInteger('seller_commission')->default(0);
            $table->unsignedBigInteger('buyer_commission')->default(0);
            // Our property: paid out of the sale money (transfer fee, tax, another dealer).
            // Someone else's: our own costs on the deal.
            $table->unsignedBigInteger('costs')->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales');
    }
};
