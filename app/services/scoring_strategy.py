from abc import ABC, abstractmethod


class ScoringStrategy(ABC):
    @abstractmethod
    def calculate_net(self, correct: int, wrong: int) -> float:
        pass

    @abstractmethod
    def calculate_score(self, net: float, total_questions: int, max_score: float) -> float:
        pass


class StandardPenaltyStrategy(ScoringStrategy):
    """Yanlışın doğruyu belirli bir oranda götürdüğü (örn. 0.25) veya götürmediği (0.0) dinamik strateji."""

    def __init__(self, penalty_ratio: float = 0.0):
        self.penalty_ratio = penalty_ratio

    def calculate_net(self, correct: int, wrong: int) -> float:
        net = correct - (wrong * self.penalty_ratio)
        return round(max(0.0, net), 2)

    def calculate_score(self, net: float, total_questions: int, max_score: float = 100.0) -> float:
        if total_questions <= 0:
            return 0.0
        raw_score = (net / total_questions) * max_score
        return round(min(max_score, max(0.0, raw_score)), 2)


def get_scoring_strategy(penalty_ratio: float) -> ScoringStrategy:
    return StandardPenaltyStrategy(penalty_ratio=penalty_ratio)