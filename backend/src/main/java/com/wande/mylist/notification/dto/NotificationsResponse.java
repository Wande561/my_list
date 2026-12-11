package com.wande.mylist.notification.dto;

import java.util.List;

public record NotificationsResponse(List<NotificationItem> items, long unread) {
}
