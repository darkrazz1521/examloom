"""Atomic server-side grading logic."""

from typing import Optional, Tuple


def grade_answer(
    selected_option: Optional[str],
    correct_option: Optional[str],
    marks_correct: float,
    marks_wrong: float,
) -> Tuple[Optional[bool], float]:
    """
    Grade a single answer and return (is_correct, marks_awarded).

    Verdict matrix
    ──────────────────────────────────────────────────────
    CORRECT     correct_option set, selected == correct   → (True,  +marks_correct)
    WRONG       correct_option set, selected != correct   → (False, -marks_wrong)
    UNATTEMPTED selected_option is None                   → (None,   0)
    UNGRADED    correct_option is None                    → (None,   0)
    ──────────────────────────────────────────────────────
    """
    # UNGRADED – no answer key for this question
    if correct_option is None:
        return None, 0.0

    # UNATTEMPTED – student didn't pick anything
    if selected_option is None:
        return None, 0.0

    # Compare (case-insensitive)
    if selected_option.upper() == correct_option.upper():
        return True, marks_correct
    else:
        return False, -marks_wrong
