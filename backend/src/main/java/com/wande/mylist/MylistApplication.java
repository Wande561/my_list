package com.wande.mylist;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class MylistApplication {

	public static void main(String[] args) {
		SpringApplication.run(MylistApplication.class, args);
	}

}
