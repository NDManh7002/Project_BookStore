package com.example.bookstore.model;

import java.math.BigDecimal;
import jakarta.persistence.*;

@Entity
@Table(name = "ebooks")
@DiscriminatorValue("EBOOK")

public class EBook extends Book {
    @Column(name = "file_format")
    private String fileFormat;
    @Column(name = "file_size_mb")
    private BigDecimal filesizeMB;
    @Column(name = "storage_path")
    private String storagePath;

    public EBook() {
    }

    public String getFileFormat() {
        return fileFormat;
    }

    public void setFileFormat(String fileFormat) {
        this.fileFormat = fileFormat;
    }

    public BigDecimal getFilesizeMB() {
        return filesizeMB;
    }

    public void setFilesizeMB(BigDecimal filesizeMB) {
        this.filesizeMB = filesizeMB;
    }

    public String getStoragePath() {
        return storagePath;
    }

    public void setStoragePath(String storagePath) {
        this.storagePath = storagePath;
    }

    public BigDecimal calculateShippingFee(int quantity) {
        return BigDecimal.ZERO;
    }

    public boolean isAvailable(int quantity) {
        return true;
    }
}
