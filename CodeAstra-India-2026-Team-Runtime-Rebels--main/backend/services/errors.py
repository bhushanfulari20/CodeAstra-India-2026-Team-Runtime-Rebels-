class AnalysisOutputError(Exception):
    """The model response is not a valid, grounded analysis."""


class AIServiceUnavailable(Exception):
    """The configured AI provider could not complete the request."""
