package com.example.bookstore.model;

import java.math.BigDecimal;
import jakarta.persistence.*;

@Entity
@Table(name = "physical_books")
@DiscriminatorValue("PHYSICAL")

public class PhysicalBook extends Book {
    @Column (name = "weight_gram")
    private int weightGram;
    @Column (name = "stock_quantity")
    private int stockQuantity;
    @Column (name = "cover_type")
    private String coverType;

    public PhysicalBook() {}


    public int getWeightGram() {
        return weightGram;
    }


    public void setWeightGram(int weightGram) {
        this.weightGram = weightGram;
    }


    public int getStockQuantity() {
        return stockQuantity;
    }


    public void setStockQuantity(int stockQuantity) {
        this.stockQuantity = stockQuantity;
    }


    public String getCoverType() {
        return coverType;
    }


    public void setCoverType(String coverType) {
        this.coverType = coverType;
    }


    public BigDecimal calculateShippingFee(int quantity){
        return BigDecimal.valueOf((long)(15000 + (long)weightGram * quantity * 10));
    }

    public boolean isAvailable(int quantity){
        return this.stockQuantity >= quantity;
    }
}
