// The slice of tests/fixtures/snapshot.full.json the data patterns gallery needs (test data only, not a result). Next cannot
// import a file outside web/, so the slice is copied; tests/ui/patterns-data.spec.ts fails if it drifts from the fixture.
export const dataPatternsFixture = {
  "meta": {
    "params": {
      "threshold": 0.95
    }
  },
  "elements": [
    {
      "id": "G-top",
      "supportedBy": [
        "S-top"
      ]
    },
    {
      "id": "S-top",
      "supportedBy": [
        "G-collision",
        "G-monitor"
      ]
    },
    {
      "id": "G-collision",
      "supportedBy": [
        "S-cells"
      ]
    },
    {
      "id": "S-cells",
      "supportedBy": [
        "G-rr-1",
        "G-rr-2",
        "G-rr-3",
        "G-rr-4",
        "G-rr-5",
        "G-rr-6",
        "G-rr-7",
        "G-rr-8",
        "G-rr-9"
      ]
    },
    {
      "id": "G-monitor"
    },
    {
      "id": "C-scope"
    },
    {
      "id": "Sn-ev"
    },
    {
      "id": "G-rr-1"
    },
    {
      "id": "G-rr-2"
    },
    {
      "id": "G-rr-3"
    },
    {
      "id": "G-rr-4"
    },
    {
      "id": "G-rr-5"
    },
    {
      "id": "G-rr-6"
    },
    {
      "id": "G-rr-7"
    },
    {
      "id": "G-rr-8"
    },
    {
      "id": "G-rr-9"
    }
  ],
  "claims": {
    "G-rr-4": {
      "status": "unsupported",
      "context": [
        "C-scope"
      ],
      "evidence": [
        "Sn-ev"
      ],
      "leaf": {
        "events": {
          "value": 13,
          "source": {
            "cite": "Fixture source (test data only)",
            "locator": "n/a",
            "url": "https://example.invalid/fixture"
          }
        },
        "miles": {
          "value": 4.5,
          "source": {
            "cite": "Fixture source (test data only)",
            "locator": "n/a",
            "url": "https://example.invalid/fixture"
          }
        },
        "observed": {
          "value": 9.0,
          "run_id": "fixture-0001"
        },
        "benchmark": {
          "value": 8.0,
          "source": {
            "cite": "Fixture source (test data only)",
            "locator": "n/a",
            "url": "https://example.invalid/fixture"
          }
        },
        "results": {
          "0": {
            "median": 0.85,
            "interval": [
              0.5,
              1.1
            ],
            "p_lt1": 0.8,
            "p_gt1": 0.05,
            "mcse": 0.004,
            "ess_i": 4000,
            "n_lt1": 3200,
            "run_id": "fixture-0001"
          },
          "0.2": {
            "median": 0.87,
            "interval": [
              0.5,
              1.1
            ],
            "p_lt1": 0.8,
            "p_gt1": 0.05,
            "mcse": 0.004,
            "ess_i": 4000,
            "n_lt1": 3200,
            "run_id": "fixture-0001"
          },
          "0.4": {
            "median": 0.89,
            "interval": [
              0.5,
              1.1
            ],
            "p_lt1": 0.8,
            "p_gt1": 0.05,
            "mcse": 0.004,
            "ess_i": 4000,
            "n_lt1": 3200,
            "run_id": "fixture-0001"
          }
        },
        "miles_needed": {
          "value": 120.0,
          "run_id": "fixture-0001"
        }
      },
      "causes": [
        {
          "spread": 0.4
        },
        {
          "defeater": "D-open"
        }
      ]
    }
  },
  "branches": {
    "G-collision": {
      "m": 1,
      "n": 3,
      "open": [
        "D-open"
      ],
      "residual": [
        "D-res"
      ],
      "coverage": 0.333
    },
    "G-monitor": {
      "m": 0,
      "n": 0,
      "open": [],
      "residual": [],
      "coverage": "n/a",
      "warning": "no defeaters identified"
    }
  },
  "ledger": [
    {
      "id": "D-open",
      "type": "rebutting",
      "target": "G-rr-4",
      "status": "open",
      "reason": "Fixture open defeater.",
      "evidence": [
        "Sn-ev"
      ]
    },
    {
      "id": "D-res",
      "type": "undermining",
      "target": "G-rr-1",
      "status": "residual",
      "reason": "Fixture accepted residual.",
      "x-std": [
        {
          "standard": "ul4600",
          "clause": "16.2",
          "title": "Metric definition",
          "relation": "partial",
          "level": "TOC"
        }
      ]
    },
    {
      "id": "D-elim",
      "type": "undercutting",
      "target": "S-cells",
      "status": "eliminated",
      "reason": "Fixture eliminated defeater."
    }
  ],
  "coverage": {
    "argument": {
      "covered": 8,
      "total": 10,
      "ratio": 0.8
    }
  },
  "odd": {
    "dimensions": {
      "city": [
        "Phoenix",
        "San Francisco",
        "Los Angeles"
      ]
    },
    "sources": {
      "city": {
        "cite": "Fixture source (test data only)",
        "locator": "n/a",
        "url": "https://example.invalid/fixture"
      }
    },
    "cells": [
      {
        "at": {
          "city": "Phoenix",
          "road_type": "arterial",
          "time_of_day": "day",
          "weather": "clear",
          "speed_band": "25-35"
        },
        "state": "covered"
      },
      {
        "at": {
          "city": "Los Angeles",
          "road_type": "freeway",
          "time_of_day": "night",
          "weather": "rain",
          "speed_band": "55+"
        },
        "state": "gap"
      }
    ]
  }
};
