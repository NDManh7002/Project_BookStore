package com.example.bookstore.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "books")
@Inheritance(strategy = InheritanceType.JOINED)
@DiscriminatorColumn(name = "book_type", discriminatorType = DiscriminatorType.STRING)

public abstract class Book {
    @Id 
    @Column (name = "book_id")
    private String bookId;
    @Column (name = "category_id", nullable = false)
    private Long categoryId;
    @Column (nullable = false)
    private String title;
    @Column (nullable = false)
    private String author;
    @Column (nullable = false)
    private BigDecimal price;
    @Column (columnDefinition = "TEXT")
    private String description;

    public Book() {}

    public abstract BigDecimal calculateShippingFee(int quantity);
    public abstract boolean isAvailable(int quantity);

    public String getBookId() {
        return bookId;
    }

    public void setBookId(String bookId) {
        this.bookId = bookId;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
    
}
