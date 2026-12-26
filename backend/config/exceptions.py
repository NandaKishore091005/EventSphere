"""Custom DRF exception handler for consistent JSON error responses."""
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        detail = response.data
        message = "An error occurred."
        if isinstance(detail, dict):
            if "detail" in detail:
                message = str(detail["detail"])
            else:
                first_key = next(iter(detail.keys()), None)
                if first_key:
                    val = detail[first_key]
                    if isinstance(val, list) and val:
                        message = f"{first_key}: {val[0]}" if first_key != "non_field_errors" else str(val[0])
                    else:
                        message = f"{first_key}: {val}"
        elif isinstance(detail, list) and detail:
            message = str(detail[0])

        response.data = {
            "success": False,
            "message": message,
            "errors": detail,
        }
    return response
