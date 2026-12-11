"""Domain errors raised by the service layer.

Services never import FastAPI; the API layer maps these to HTTP responses in main.py.
"""


class DomainError(Exception):
    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    status_code = 404


class ConflictError(DomainError):
    """The request clashes with the current state (duplicate code, not enough seats...)."""

    status_code = 409


class BusinessRuleError(DomainError):
    """The request breaks a business rule (booking a past event, cancelling too late...)."""

    status_code = 400


class AuthenticationError(DomainError):
    status_code = 401


class PermissionDeniedError(DomainError):
    status_code = 403
