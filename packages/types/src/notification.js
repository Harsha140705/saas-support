export var NotificationType;
(function (NotificationType) {
    NotificationType["TicketAssigned"] = "ticket_assigned";
    NotificationType["TicketUpdated"] = "ticket_updated";
    NotificationType["CommentAdded"] = "comment_added";
    NotificationType["InternalNoteAdded"] = "internal_note_added";
    NotificationType["Mentioned"] = "mentioned";
    NotificationType["SlaWarning"] = "sla_warning";
    NotificationType["SlaBreach"] = "sla_breach";
    NotificationType["TicketResolved"] = "ticket_resolved";
    NotificationType["TicketReopened"] = "ticket_reopened";
    NotificationType["TeamMention"] = "team_mention";
    NotificationType["DigestReady"] = "digest_ready";
    NotificationType["SystemAlert"] = "system_alert";
})(NotificationType || (NotificationType = {}));
//# sourceMappingURL=notification.js.map