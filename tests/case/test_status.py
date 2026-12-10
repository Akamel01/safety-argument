"""S1 T068: claim status through `safetycase assemble` (FR-015, ADR 0009 as amended), one fixture per rule line."""
import pytest
from status_fixtures import FAIL, OK, RR, WORSE, assemble, defeater, leaf_case, results, run_assemble

TOO_CLOSE = "too close to call at this run size"


def top(tmp_path, case, res, defeaters=()):
    return assemble(tmp_path, case, res, defeaters)["G-top"]


def strategy_case():
    return {"G-top": {"text": "Claim.", "supportedBy": "S-arg"},
            "S-arg": {"text": "Strategy.", "x-cae-block": "decomposition", "supportedBy": "G-leaf"},
            "G-leaf": {"text": "Leaf.", "supportedBy": "Sn-ev"}, "Sn-ev": {"text": "Evidence."}}


def evidence_case():
    return {"G-top": {"text": "Claim.", "supportedBy": "Sn-ev"}, "Sn-ev": {"text": "Evidence."}}


# Rule: leaf supported if P(RR<1) - 2 x MCSE >= threshold at every spread
def test_leaf_supported_at_every_spread(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=OK))
    assert c["status"] == "supported" and "label" not in c and "causes" not in c


def test_leaf_exactly_at_threshold_is_supported(tmp_path):
    # 0.9375 - 2 x 0.03125 == 0.875 exactly: the criterion is >=
    c = top(tmp_path, leaf_case(), results(phoenix_injury=(0.9375, 0.03125)))
    assert c["status"] == "supported" and "label" not in c


def test_leaf_mcse_just_below_threshold_is_unsupported_and_labelled(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=(0.9375, 0.03126)))
    assert c["status"] == "unsupported" and c["label"] == TOO_CLOSE


# Rule: otherwise unsupported, labelled when within 2 x MCSE of the threshold
def test_leaf_mixed_spreads_one_failing_is_unsupported(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=[OK, OK, FAIL]))
    assert c["status"] == "unsupported" and "label" not in c


def test_leaf_far_from_threshold_has_no_label(tmp_path):
    assert "label" not in top(tmp_path, leaf_case(), results(phoenix_injury=FAIL))


def test_leaf_label_when_only_one_spread_is_close(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=[OK, FAIL, (0.9, 0.03)]))
    assert c["status"] == "unsupported" and c["label"] == TOO_CLOSE


# Rule: leaf defeated if P(RR>1) - 2 x MCSE >= threshold at any spread
def test_leaf_defeated_at_one_spread(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=[OK, OK, WORSE]))
    assert c["status"] == "defeated" and "label" not in c


def test_leaf_defeated_exactly_at_threshold(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=[OK, OK, (0.0625, 0.03125)]))  # P(RR>1) = 0.9375
    assert c["status"] == "defeated"


def test_leaf_defeated_mcse_just_below_is_unsupported_and_labelled(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=[OK, OK, (0.0625, 0.03126)]))
    assert c["status"] == "unsupported" and c["label"] == TOO_CLOSE


# Rule: precedence defeated > unsupported > supported
def test_precedence_defeated_over_unsupported_spread(tmp_path):
    assert top(tmp_path, leaf_case(), results(phoenix_injury=[FAIL, OK, WORSE]))["status"] == "defeated"


def test_precedence_defeated_over_open_defeater(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=WORSE), [defeater("G-top")])
    assert c["status"] == "defeated"


# Rule: an open defeater (any type) on the claim, its strategy or supporting evidence caps at unsupported
@pytest.mark.parametrize("kind", ["rebutting", "undermining", "undercutting"])
@pytest.mark.parametrize("target", ["G-top", "Sn-ev"])
def test_open_defeater_caps_supported_leaf(tmp_path, kind, target):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=OK), [defeater(target, type=kind)])
    assert c["status"] == "unsupported" and "label" not in c


def test_open_defeater_on_strategy_caps_the_claim_it_supports(tmp_path):
    claims = assemble(tmp_path, strategy_case(), results(), [defeater("S-arg")])
    assert claims["G-top"]["status"] == "unsupported"
    assert claims["G-leaf"]["status"] == "supported"


def test_open_defeater_caps_a_claim_that_would_otherwise_be_supported_at_the_boundary(tmp_path):
    c = top(tmp_path, leaf_case(), results(phoenix_injury=(0.9375, 0.03125)), [defeater("G-top")])
    assert c["status"] == "unsupported"


@pytest.mark.parametrize("status", ["eliminated", "residual"])
def test_closed_defeater_does_not_cap(tmp_path, status):
    ds = [defeater("G-top", status), defeater("Sn-ev", status, id="D-2")]
    assert top(tmp_path, leaf_case(), results(phoenix_injury=OK), ds)["status"] == "supported"


# Rule: undeveloped claim, undeveloped strategy or empty support set is unsupported
def test_undeveloped_claim_is_unsupported(tmp_path):
    assert top(tmp_path, {"G-top": {"text": "Claim.", "undeveloped": True}}, results())["status"] == "unsupported"


def test_undeveloped_strategy_leaves_claim_unsupported(tmp_path):
    case = {"G-top": {"text": "Claim.", "supportedBy": "S-arg"},
            "S-arg": {"text": "Strategy.", "x-cae-block": "decomposition", "undeveloped": True}}
    assert top(tmp_path, case, results())["status"] == "unsupported"


def test_empty_support_set_is_unsupported(tmp_path):
    assert top(tmp_path, {"G-top": {"text": "Claim."}}, results())["status"] == "unsupported"


# Rule: a non-rate leaf with evidence is supported unless capped
def test_non_rate_leaf_with_evidence_is_supported(tmp_path):
    assert top(tmp_path, evidence_case(), results())["status"] == "supported"


def test_non_rate_leaf_capped_by_open_defeater(tmp_path):
    assert top(tmp_path, evidence_case(), results(), [defeater("Sn-ev")])["status"] == "unsupported"


# Rule: strategies and evidence have no status of their own
def test_only_claims_have_a_status(tmp_path):
    assert set(assemble(tmp_path, strategy_case(), results())) == {"G-top", "G-leaf"}


# Rule: parent claim takes the worst of its supports (all required)
def parent_case(*cities):
    case = {"G-top": {"text": "Parent.", "supportedBy": "S-arg"},
            "S-arg": {"text": "Strategy.", "x-cae-block": "decomposition", "supportedBy": [f"G-{c}" for c in cities]},
            "Sn-ev": {"text": "Evidence."}}
    for c in cities:
        case[f"G-{c}"] = {"text": c, "supportedBy": "Sn-ev", "x-rate-ratio": {**RR["x-rate-ratio"], "city": c}}
    return case


@pytest.mark.parametrize("a, b, want", [
    (OK, OK, "supported"), (OK, FAIL, "unsupported"), (FAIL, OK, "unsupported"), (OK, WORSE, "defeated"),
    (FAIL, WORSE, "defeated"), (WORSE, WORSE, "defeated"),
])
def test_parent_takes_worst_support(tmp_path, a, b, want):
    res = results(san_francisco_injury=a, los_angeles_injury=b)
    claims = assemble(tmp_path, parent_case("san_francisco", "los_angeles"), res)
    assert claims["G-top"]["status"] == want


def test_parent_with_undeveloped_branch_is_unsupported(tmp_path):
    case = parent_case("san_francisco")
    case["S-arg"]["supportedBy"] = ["G-san_francisco", "G-mon"]
    case["G-mon"] = {"text": "Monitoring.", "undeveloped": True}
    assert top(tmp_path, case, results(san_francisco_injury=OK))["status"] == "unsupported"


def test_open_defeater_on_a_deeper_strategy_propagates_to_the_root(tmp_path):
    case = {"G-top": {"text": "Parent.", "supportedBy": "S-top"},
            "S-top": {"text": "Strategy.", "x-cae-block": "decomposition", "supportedBy": "G-mid"},
            "G-mid": {"text": "Mid.", "supportedBy": "S-arg"},
            "S-arg": {"text": "Strategy.", "x-cae-block": "decomposition", "supportedBy": "G-leaf"},
            "G-leaf": {"text": "Leaf.", "supportedBy": "Sn-ev"}, "Sn-ev": {"text": "Evidence."}}
    claims = assemble(tmp_path, case, results(), [defeater("S-arg")])
    assert [claims[i]["status"] for i in ("G-leaf", "G-mid", "G-top")] == ["supported", "unsupported", "unsupported"]


# Not a rule line: a rate-ratio claim with no results must not get a silent status
def test_missing_results_for_a_rate_ratio_claim_fails(tmp_path):
    r, _ = run_assemble(tmp_path, leaf_case(), results())
    assert r.returncode == 1 and "phoenix.any_injury" in r.stderr


# Undeveloped or empty comes first, for every claim type: good results cannot rescue a rate-ratio claim
def test_undeveloped_rate_ratio_claim_is_unsupported_despite_good_results(tmp_path):
    case = {"G-top": {"text": "Claim.", "undeveloped": True, **RR}}
    assert top(tmp_path, case, results(phoenix_injury=OK))["status"] == "unsupported"


def test_undeveloped_rate_ratio_claim_needs_no_results(tmp_path):
    case = {"G-top": {"text": "Claim.", "undeveloped": True, **RR}}
    assert top(tmp_path, case, results())["status"] == "unsupported"


def test_rate_ratio_claim_with_empty_support_set_is_unsupported_despite_good_results(tmp_path):
    case = {"G-top": {"text": "Claim.", **RR}}
    c = top(tmp_path, case, results(phoenix_injury=OK))
    assert c["status"] == "unsupported" and "causes" not in c


def test_undeveloped_rate_ratio_claim_with_open_defeater_lists_it(tmp_path):
    case = {"G-top": {"text": "Claim.", "undeveloped": True, **RR}}
    c = top(tmp_path, case, results(phoenix_injury=OK), [defeater("G-top")])
    assert c["status"] == "unsupported" and c["causes"] == [{"defeater": "D-1"}]


# Pinned: a strategy supported only by evidence supports no claim, so the claim above it is unsupported
def test_strategy_supported_only_by_evidence_leaves_claim_unsupported(tmp_path):
    case = {"G-top": {"text": "Claim.", "supportedBy": "S-arg"},
            "S-arg": {"text": "Strategy.", "x-cae-block": "decomposition", "supportedBy": "Sn-ev"},
            "Sn-ev": {"text": "Evidence."}}
    assert top(tmp_path, case, results())["status"] == "unsupported"


# Results without a threshold or spreads cannot decide a rate-ratio claim: fail, never guess
@pytest.mark.parametrize("field, value", [("threshold", None), ("spreads", None), ("spreads", [])])
def test_results_missing_threshold_or_spreads_fail_clearly(tmp_path, field, value):
    res = results(phoenix_injury=OK)
    if value is None:
        del res["params"][field]
    else:
        res["params"][field] = value
    r, _ = run_assemble(tmp_path, leaf_case(), res)
    assert r.returncode == 1 and field in r.stderr
