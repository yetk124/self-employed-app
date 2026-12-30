from datetime import date, timedelta


def days_ago(days: int) -> str:
    return (date.today() - timedelta(days=days)).isoformat()
