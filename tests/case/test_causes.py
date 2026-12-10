"""S1 T069: causes of an unsupported rate-ratio claim through `safetycase assemble` (FR-016)."""
from status_fixtures import FAIL, OK, WORSE, assemble, defeater, leaf_case, results


def causes(tmp_path, res, defeaters=(), case=None):
    return assemble(tmp_path, case or leaf_case(), res, defeaters)["G-top"].get("causes")


def test_every_failing_spread_is_listed_in_order(tmp_path):
    assert causes(tmp_path, results(phoenix_injury=[FAIL, OK, FAIL])) == [{"spread": 0}, {"spread": 0.4}]


def test_all_spreads_failing(tmp_path):
    assert causes(tmp_path, results(phoenix_injury=FAIL)) == [{"spread": 0}, {"spread": 0.2}, {"spread": 0.4}]


def test_open_defeater_alone_lists_only_the_defeater(tmp_path):
    assert causes(tmp_path, results(phoenix_injury=OK), [defeater("G-top")]) == [{"defeater": "D-1"}]


def test_spreads_and_defeaters_are_all_listed(tmp_path):
    ds = [defeater("Sn-ev", id="D-2"), defeater("G-top", id="D-1")]
    assert causes(tmp_path, results(phoenix_injury=[OK, FAIL, OK]), ds) == [
        {"spread": 0.2}, {"defeater": "D-1"}, {"defeater": "D-2"}]


def test_closed_defeaters_are_not_causes(tmp_path):
    ds = [defeater("G-top", "residual"), defeater("Sn-ev", "eliminated", id="D-2")]
    assert causes(tmp_path, results(phoenix_injury=FAIL), ds) == [{"spread": 0}, {"spread": 0.2}, {"spread": 0.4}]


def test_strategy_defeater_is_a_cause_of_the_claim_it_supports(tmp_path):
    case = {"G-top": {"text": "C.", "supportedBy": "S-arg"},
            "S-arg": {"text": "S.", "x-cae-block": "decomposition", "supportedBy": "G-leaf"},
            "G-leaf": {"text": "L.", "supportedBy": "Sn-ev"}, "Sn-ev": {"text": "E."}}
    assert causes(tmp_path, results(), [defeater("S-arg")], case) == [{"defeater": "D-1"}]


def test_supported_claim_has_no_causes(tmp_path):
    assert causes(tmp_path, results(phoenix_injury=OK), [defeater("G-top", "residual")]) is None


def test_defeated_claim_has_no_causes(tmp_path):
    assert causes(tmp_path, results(phoenix_injury=WORSE), [defeater("G-top")]) is None
