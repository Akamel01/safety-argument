"""S1 (T184, FR-056): no release tag in the repository, no release."""


def test_release_refuses_without_release_tag(rel):
    for args in ((), ("v0.1.0",)):
        r = rel.release(*args)
        assert r.returncode != 0
        assert "no release tag" in (r.stdout + r.stderr).lower()
        assert rel.wrangler_calls() == []
