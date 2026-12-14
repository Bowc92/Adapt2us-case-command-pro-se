"""Local draft research assistance, not legal advice or filing."""
def draft(approved_excerpt, *, gateway, model, authorize):
    if not callable(authorize) or authorize("case-command-pro-se","ai.draft") is not True:
        raise PermissionError("Case capability not approved")
    if not isinstance(approved_excerpt,str) or not 1 <= len(approved_excerpt) <= 16000:
        raise ValueError("Invalid excerpt")
    r = gateway("lemonade",model,[{"role":"user","content":approved_excerpt}])
    if r.get("execution") != "none" or not isinstance(r.get("content"),str):
        raise ValueError("Unexpected response")
    return {"draft":r["content"],"citations_verified":False,"filed":False,"requires_human_review":True}
