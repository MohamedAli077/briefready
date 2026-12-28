import os

import run


def test_the_example_text_is_not_used_as_a_key(tmp_path, monkeypatch):
    for k in ("GEMINI_API_KEY", "GEMINI_MODEL"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setattr(os, "environ", dict(os.environ))
    f = tmp_path / ".env"
    f.write_text("GEMINI_API_KEY=paste-your-gemini-key-here\nGEMINI_MODEL=some-model\n", encoding="utf-8")
    run.load_env(f)
    assert "GEMINI_API_KEY" not in os.environ
    assert os.environ["GEMINI_MODEL"] == "some-model"
