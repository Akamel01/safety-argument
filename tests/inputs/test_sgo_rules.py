"""S1: SGO two-pass de-duplication, field checks and VRU groups (review round 1). Through the CLI seam."""
import json
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
HEADER = "Report ID,Report Version,Same Incident ID,Reporting Entity,City,State,Crash With"
W = "Waymo LLC"


def cli(*args):
    return subprocess.run(["uv", "run", "--quiet", "safetycase", *args], cwd=ROOT, capture_output=True, text=True)


def run_csv(tmp_path, *rows, header=HEADER):
    f = tmp_path / "x.csv"
    f.write_text("\n".join([header, *rows]) + "\n")
    return cli("sgo", "--csv", str(f))


def phoenix(tmp_path, *rows):
    r = run_csv(tmp_path, *rows)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout)["per_city"]["Phoenix, AZ"]


def test_pass_a_highest_version_per_report_id(tmp_path):
    c = phoenix(tmp_path, f"R1,1,I1,{W},Phoenix,AZ,Non-Motorist: Cyclist", f"R1,2,I1,{W},Phoenix,AZ,SUV")
    assert (c["incidents"], c["vru"]) == (1, 0)


def test_pass_b_tie_keeps_lowest_report_id_whatever_the_file_order(tmp_path):
    rows = [f"R2,1,I1,{W},Phoenix,AZ,Motorcycle", f"R1,1,I1,{W},Phoenix,AZ,SUV"]
    assert phoenix(tmp_path, *rows)["vru"] == 0  # R1 (SUV) wins
    assert phoenix(tmp_path, *reversed(rows))["vru"] == 0


def test_pass_b_higher_version_beats_lower_report_id(tmp_path):
    assert phoenix(tmp_path, f"R1,1,I1,{W},Phoenix,AZ,SUV", f"R2,2,I1,{W},Phoenix,AZ,Motorcycle")["vru"] == 1


@pytest.mark.parametrize("crash,expected", [
    ("Non-Motorist: Pedestrian", 1), ("Non-Motorist: Cyclist", 1), ("Motorcycle", 1),
    ("Non-Motorist: Scooter - Skateboard", 0), ("Non-Motorist: Other", 0), ("SUV", 0)])
def test_vru_groups_match_the_hub(tmp_path, crash, expected):
    assert phoenix(tmp_path, f"R1,1,I1,{W},Phoenix,AZ,{crash}")["vru"] == expected


def test_incident_shared_across_cities_counts_in_each(tmp_path):
    r = run_csv(tmp_path, f"R1,1,I1,{W},Phoenix,AZ,Motorcycle", f"R2,1,I1,{W},Tempe,AZ,Motorcycle")
    pc = json.loads(r.stdout)["per_city"]
    assert pc["Phoenix, AZ"]["incidents"] == 1 and pc["Tempe, AZ"]["incidents"] == 1


@pytest.mark.parametrize("col", ["Report ID", "Same Incident ID", "City", "State", "Report Version", "Crash With"])
def test_blank_field_names_row_and_column(tmp_path, col):
    vals = {"Report ID": "R1", "Report Version": "1", "Same Incident ID": "I1", "Reporting Entity": W,
            "City": "Phoenix", "State": "AZ", "Crash With": "SUV"}
    vals[col] = ""
    r = run_csv(tmp_path, ",".join(vals.values()))
    assert r.returncode != 0
    assert "row 1" in r.stderr and col in r.stderr


def test_non_numeric_version_names_row_and_column(tmp_path):
    r = run_csv(tmp_path, f"R1,abc,I1,{W},Phoenix,AZ,SUV")
    assert r.returncode != 0
    assert "row 1" in r.stderr and "Report Version" in r.stderr


def test_missing_column_fails(tmp_path):
    r = run_csv(tmp_path, f"R1,1,I1,{W},Phoenix,AZ", header=HEADER.rsplit(",", 1)[0])
    assert r.returncode != 0
    assert "Crash With" in r.stderr
