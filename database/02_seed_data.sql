use bookstore_db;

insert into users (fullname, email, password_hash, role) values
    ('Nguyen Duc Manh', 'admin@bookstore.com', '123456', 'ADMIN'),
    ('Liu Si Minh','staff@bookstore.com','123456','STAFF'),
    ('Nguyen Van A','customer@bookstore.com','1234','CUSTOMER');
    
insert into categories (name) values
	('Công Nghệ Thông Tin'),
    ('Kỹ Năng Sống'),
    ('Toán Học');
    
insert into books (book_id, category_id, book_type, title, author, price, description) values
    ('BK001', 1, 'PHYSICAL', 'Clean Code (Sách giấy)', 'Robert C. Martin', 250000.00, 'Sách lập trình bản in bìa mềm'),
    ('BK002', 1, 'EBOOK',    'Clean Code (E-book)',    'Robert C. Martin', 120000.00, 'Bản đọc kỹ thuật số PDF'),
    ('BK003', 2, 'PHYSICAL', 'Soccer Tips (Sách giấy)', 'Martin J.Ronaldo', 300000.00, 'Sách cho người mới bắt đầu về bóng đá in bìa mềm'),
    ('BK004', 3, 'EBOOK',    'Library of Games (E-book)',    'Martin J.Ronaldo', 140000.00, 'Sách về game điện tử PDF');
    
insert into physical_books (book_id, weight_gram, stock_quantity, cover_type) values
    ('BK001', 450, 10, 'Bìa mềm'),
    ('BK003', 400, 20, 'Bìa mềm');
    
insert into ebooks (book_id, file_format, file_size_mb, storage_path) values
    ('BK002', 'PDF', 4.50, 'clean-code.pdf'),
    ('BK004', 'PDF', 5.00, 'Library-of-Games.pdf');

COMMIT;