drop database if exists bookstore_db;
create database if not exists bookstore_db
	character set utf8mb4 collate utf8mb4_unicode_ci;
use bookstore_db;

create table users (
	user_id bigint auto_increment primary key,
    fullname varchar(100) not null,
    email varchar(100) unique not null,
    password_hash varchar(255) not null,
    role enum('CUSTOMER', 'STAFF', 'ADMIN'),
    create_at datetime default current_timestamp
);

create table categories(
	category_id bigint auto_increment primary key,
    name varchar(100) not null
);

CREATE TABLE books (
    book_id VARCHAR(25) PRIMARY KEY,
    category_id BIGINT not null,
    FOREIGN KEY (category_id)
        REFERENCES categories (category_id),
    book_type ENUM('PHYSICAL', 'EBOOK') NOT NULL,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(150) NOT NULL,
    price DECIMAL(12 , 2 ) NOT NULL,
    description TEXT
);

create table physical_books(
	book_id varchar(25) primary key,
    foreign key (book_id) references books(book_id) on delete cascade,
    weight_gram int not null,
    stock_quantity int default 0,
    cover_type varchar(50) not null
);

create table ebooks(
	book_id varchar(25) primary key,
    foreign key (book_id) references books(book_id) on delete cascade,
    file_format varchar(20) not null,
    file_size_mb decimal(6,2),
    storage_path varchar(255) not null
);

create table orders(
	order_id varchar(25) primary key,
    customer_id bigint not null,
    foreign key (customer_id) references users(user_id),
    total_amount decimal(12,2) default 0,
    status enum('PENDING_PAYMENT','PAID_PROCESSING','COMPLETED','CANCELLED'),
    created_at datetime default current_timestamp,
    shipping_fee decimal(12,2) default 0,
    shipping_address varchar(255)
);

create table order_details(
	detail_id varchar(25) primary key,
    order_id varchar(25) not null,
    foreign key (order_id) references orders(order_id) on delete cascade,
    book_id varchar(25) not null,
    foreign key (book_id) references books(book_id),
    quantity int not null,
    unit_price decimal(12,2) not null
);

create table digital_library(
	customer_id bigint not null,
    foreign key (customer_id) references users(user_id),
    ebook_id varchar(25) not null,
    foreign key (ebook_id) references ebooks(book_id),
    unlocked_at datetime default current_timestamp,
    primary key(customer_id, ebook_id)
);

create table shipments(
	shipment_id varchar(25) primary key,
    order_id varchar(25) unique not null,
    foreign key (order_id) references orders(order_id),
    shipment_address varchar(255),
    tracking_code varchar(25),
    status enum('WAITING_CONFIRM','SHIPPING','DELIVERED')
);