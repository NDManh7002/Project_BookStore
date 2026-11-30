package com.example.bookstore.model;

import java.io.Serializable;

public class DigitalLibraryId implements Serializable{
    private Long customerId;
    private String ebookId;
    public DigitalLibraryId(){}

    public DigitalLibraryId(Long customerId,String ebookId){
        this.customerId = customerId;
        this.ebookId = ebookId;
    }

    @Override
    public int hashCode() {
        final int prime = 31;
        int result = 1;
        result = prime * result + ((customerId == null) ? 0 : customerId.hashCode());
        result = prime * result + ((ebookId == null) ? 0 : ebookId.hashCode());
        return result;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj)
            return true;
        if (obj == null)
            return false;
        if (getClass() != obj.getClass())
            return false;
        DigitalLibraryId other = (DigitalLibraryId) obj;
        if (customerId == null) {
            if (other.customerId != null)
                return false;
        } else if (!customerId.equals(other.customerId))
            return false;
        if (ebookId == null) {
            if (other.ebookId != null)
                return false;
        } else if (!ebookId.equals(other.ebookId))
            return false;
        return true;
    }
    
}
