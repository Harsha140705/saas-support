export var EventType;
(function (EventType) {
    EventType["Created"] = "created";
    EventType["StatusChanged"] = "status_changed";
    EventType["PriorityChanged"] = "priority_changed";
    EventType["AssigneeChanged"] = "assignee_changed";
    EventType["TeamChanged"] = "team_changed";
    EventType["CategoryChanged"] = "category_changed";
    EventType["TagsChanged"] = "tags_changed";
    EventType["SlaBreached"] = "sla_breached";
    EventType["SlaPaused"] = "sla_paused";
    EventType["SlaResumed"] = "sla_resumed";
    EventType["AttachmentAdded"] = "attachment_added";
    EventType["AttachmentRemoved"] = "attachment_removed";
    EventType["Merged"] = "merged";
    EventType["TicketSplit"] = "ticket_split";
    EventType["Reopened"] = "reopened";
    EventType["SubjectChanged"] = "subject_changed";
    EventType["CustomFieldChanged"] = "custom_field_changed";
    EventType["Snoozed"] = "snoozed";
    EventType["SnoozedExpired"] = "snooze_expired";
})(EventType || (EventType = {}));
//# sourceMappingURL=event.js.map