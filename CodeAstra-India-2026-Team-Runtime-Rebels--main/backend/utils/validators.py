MAX_REQUEST_LENGTH = 10_000
MIN_REQUEST_LENGTH = 10


def validate_request_text(value: str) -> str:
    trimmed = value.strip()
    if len(trimmed) < MIN_REQUEST_LENGTH:
        raise ValueError(
            "Please provide at least 10 characters describing the client request."
        )
    if len(trimmed) > MAX_REQUEST_LENGTH:
        raise ValueError("Request text must not exceed 10,000 characters.")
    return value
