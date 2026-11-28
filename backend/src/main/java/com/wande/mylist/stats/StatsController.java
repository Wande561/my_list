package com.wande.mylist.stats;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.wande.mylist.security.UserPrincipal;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

	private final StatsService statsService;

	public StatsController(StatsService statsService) {
		this.statsService = statsService;
	}

	@GetMapping
	public StatsResponse stats(@AuthenticationPrincipal UserPrincipal principal,
			@RequestParam(defaultValue = "14") int days) {
		return statsService.stats(principal.id(), days);
	}

}
