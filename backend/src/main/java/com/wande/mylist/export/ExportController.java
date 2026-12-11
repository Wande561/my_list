package com.wande.mylist.export;

import java.time.format.DateTimeFormatter;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.wande.mylist.security.UserPrincipal;

@RestController
@RequestMapping("/api/export")
public class ExportController {

	private final ExportService exportService;

	public ExportController(ExportService exportService) {
		this.exportService = exportService;
	}

	@GetMapping
	public ResponseEntity<ExportResponse> export(@AuthenticationPrincipal UserPrincipal principal) {
		var data = exportService.export(principal.id());
		String filename = "my-list-" + DateTimeFormatter.ofPattern("yyyyMMdd").format(data.exportedAt().atZone(java.time.ZoneOffset.UTC))
				+ ".json";

		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
				.body(data);
	}

}
