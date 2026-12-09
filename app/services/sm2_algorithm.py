from datetime import date, timedelta
from dataclasses import dataclass


@dataclass
class SM2Result:
    easiness_factor: float
    interval_days: int
    repetitions: int
    next_review_date: date


def calculate_sm2(quality: int, repetitions: int, easiness_factor: float, interval_days: int) -> SM2Result:
    """
    quality: 0-5 arası hatırlama puanı (3 ve üzeri başarılı kabul edilir)
    """
    quality = max(0, min(5, quality))

    if quality < 3:
        new_repetitions = 0
        new_interval = 1
    else:
        if repetitions == 0:
            new_interval = 1
        elif repetitions == 1:
            new_interval = 6
        else:
            new_interval = round(interval_days * easiness_factor)
        new_repetitions = repetitions + 1

    new_ef = easiness_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    new_ef = round(max(1.3, new_ef), 2)

    return SM2Result(
        easiness_factor=new_ef,
        interval_days=new_interval,
        repetitions=new_repetitions,
        next_review_date=date.today() + timedelta(days=new_interval),
    )