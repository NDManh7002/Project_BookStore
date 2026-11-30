package com.example.bookstore.controller;

import com.example.bookstore.model.Book;
import com.example.bookstore.repository.BookRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController 
public class BookTestController {
    private final BookRepository bookRepository;
    public BookTestController(BookRepository bookRepository){
        this.bookRepository = bookRepository;
    }
    @GetMapping("/api/test-books")
    public List<Book> getAllBooks(){
        return bookRepository.findAll();
    }
}
