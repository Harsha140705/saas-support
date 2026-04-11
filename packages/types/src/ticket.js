export var TicketStatus;
(function (TicketStatus) {
    TicketStatus["Open"] = "open";
    TicketStatus["Pending"] = "pending";
    TicketStatus["InProgress"] = "in_progress";
    TicketStatus["OnHold"] = "on_hold";
    TicketStatus["Resolved"] = "resolved";
    TicketStatus["Closed"] = "closed";
    TicketStatus["Reopened"] = "reopened";
})(TicketStatus || (TicketStatus = {}));
export var TicketPriority;
(function (TicketPriority) {
    TicketPriority["Low"] = "low";
    TicketPriority["Medium"] = "medium";
    TicketPriority["High"] = "high";
    TicketPriority["Urgent"] = "urgent";
    TicketPriority["Critical"] = "critical";
})(TicketPriority || (TicketPriority = {}));
export var TicketChannel;
(function (TicketChannel) {
    TicketChannel["Email"] = "email";
    TicketChannel["Portal"] = "portal";
    TicketChannel["Api"] = "api";
    TicketChannel["Chat"] = "chat";
    TicketChannel["Phone"] = "phone";
    TicketChannel["Social"] = "social";
})(TicketChannel || (TicketChannel = {}));
//# sourceMappingURL=ticket.js.map