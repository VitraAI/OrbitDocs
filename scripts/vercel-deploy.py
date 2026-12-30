#!/usr/bin/env python3
"""Deploy the documentation site to Vercel by hand (deploy-docs.yml, rollback-docs.yml; RELEASING.md).

Vercel never deploys on its own: the project's Git deployments are off. A
deploy workflow runs this, and Vercel builds the commit exactly as it did on a
push (same Node.js, same environment variables, same build), from GitHub:

  deploy --target staging|production|preview --ref <branch> --sha <commit>
      Creates a deployment of <commit> on <branch> (a preview, or production
      for --target production), waits until it is ready, then checks that
      every domain of that target now serves it, and points any that don't:
        production  the project's production domains (promoting the
                    deployment if production is pinned to an older one, as
                    after a rollback)
        staging     the domains of the `staging` branch
        preview     the branch's own domains, if it has any
  rollback [--to <deployment id or URL>]
      Points production back to an earlier production deployment: the given
      one, or the newest ready one before the one live now (Vercel's instant
      rollback). Nothing is rebuilt.

The deployment is created by the owner of VERCEL_TOKEN, a member of the Vercel
team, so a commit's author doesn't need a Vercel seat (Vercel blocks a Git
deployment whose commit author isn't in the team).

Env: VERCEL_TOKEN (secret), VERCEL_ORG_ID (the team id), VERCEL_PROJECT_ID,
and from GitHub Actions GITHUB_REPOSITORY_ID, GITHUB_ACTOR, GITHUB_SERVER_URL,
GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_STEP_SUMMARY, GITHUB_OUTPUT.
Never prints the token. Standard library only.
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://api.vercel.com"
DONE = {"READY", "ERROR", "CANCELED", "BLOCKED"}


def env(name):
    value = os.environ.get(name, "")
    if not value:
        sys.exit(f"vercel-deploy: {name} is not set")
    return value


def call(method, path, body=None, query=None):
    q = {"teamId": env("VERCEL_ORG_ID"), **(query or {})}
    url = f"{API}{path}?{urllib.parse.urlencode(q)}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", f"Bearer {env('VERCEL_TOKEN')}")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as res:
                raw = res.read()
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as err:
            detail = err.read().decode(errors="replace")[:500]
            if err.code in (429, 500, 502, 503, 504) and attempt < 3:
                time.sleep(5 * (attempt + 1))
                continue
            sys.exit(f"vercel-deploy: {method} {path} failed: HTTP {err.code} {detail}")
        except urllib.error.URLError as err:
            if attempt < 3:
                time.sleep(5 * (attempt + 1))
                continue
            sys.exit(f"vercel-deploy: {method} {path} failed: {err.reason}")


def out(key, value):
    path = os.environ.get("GITHUB_OUTPUT")
    if path:
        with open(path, "a") as f:
            f.write(f"{key}={value}\n")


def summary(text):
    print(text)
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if path:
        with open(path, "a") as f:
            f.write(text + "\n")


def project():
    return call("GET", f"/v9/projects/{env('VERCEL_PROJECT_ID')}")


def domains_for(target, ref):
    """The domains a deployment of this target and branch should serve."""
    found = call("GET", f"/v9/projects/{env('VERCEL_PROJECT_ID')}/domains", query={"limit": "100"}).get("domains", [])
    usable = [d for d in found if not d.get("redirect")]
    if target == "production":
        return [d["name"] for d in usable if not d.get("gitBranch") and not d.get("customEnvironmentId")]
    return [d["name"] for d in usable if d.get("gitBranch") == ref]


def serving(domain):
    """The deployment id a domain serves now (None if it serves none)."""
    try:
        return call("GET", f"/v4/aliases/{domain}").get("deploymentId")
    except SystemExit:
        return None


def wait(dep_id, timeout_min=40):
    deadline = time.time() + timeout_min * 60
    state = ""
    while time.time() < deadline:
        d = call("GET", f"/v13/deployments/{dep_id}")
        if d.get("readyState") != state:
            state = d.get("readyState")
            print(f"vercel-deploy: {dep_id} is {state}")
        if state in DONE:
            return d
        time.sleep(10)
    sys.exit(f"vercel-deploy: {dep_id} not ready after {timeout_min} minutes")


def point_domains(dep, target, ref):
    """Make every domain of the target serve this deployment; True when all do."""
    dep_id = dep["id"]
    domains = domains_for(target, ref)
    if not domains:
        return True
    pending = [d for d in domains if serving(d) != dep_id]
    if pending and target == "production":
        # Production is pinned to an older deployment (after a rollback, or
        # when Vercel doesn't move the domains itself): promote this one.
        print(f"vercel-deploy: promoting {dep_id} to production ({', '.join(pending)} still serve another deployment)")
        call("POST", f"/v10/projects/{env('VERCEL_PROJECT_ID')}/promote/{dep_id}")
    elif pending:
        for domain in pending:
            print(f"vercel-deploy: pointing {domain} at {dep_id}")
            call("POST", f"/v2/deployments/{dep_id}/aliases", body={"alias": domain})
    for _ in range(30):  # a promotion finishes within a minute or two
        pending = [d for d in domains if serving(d) != dep_id]
        if not pending:
            break
        time.sleep(10)
    for domain in domains:
        mark = "serves it" if domain not in pending else "**still serves another deployment**"
        summary(f"- `{domain}` {mark}")
    return not pending


def deploy(args):
    repo_id = env("GITHUB_REPOSITORY_ID")
    run_url = f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/runs/{os.environ.get('GITHUB_RUN_ID', '')}"
    body = {
        "name": project()["name"],
        "project": env("VERCEL_PROJECT_ID"),
        "gitSource": {"type": "github", "repoId": repo_id, "ref": args.ref, "sha": args.sha},
        "meta": {"deployedBy": os.environ.get("GITHUB_ACTOR", ""), "githubRun": run_url},
    }
    if args.target == "production":
        body["target"] = "production"
    created = call("POST", "/v13/deployments", body=body, query={"forceNew": "1"})
    dep_id = created["id"]
    summary(f"### {args.target}: `{args.ref}` at `{args.sha[:8]}`, deployment `{dep_id}`")
    dep = wait(dep_id)
    url = f"https://{dep.get('url', '')}"
    out("deployment_id", dep_id)
    out("url", url)
    if dep.get("readyState") != "READY":
        reason = dep.get("errorMessage") or dep.get("readyStateReason") or dep.get("errorCode") or ""
        summary(f"**{dep.get('readyState')}**: {reason}\n\nBuild log: {dep.get('inspectorUrl') or 'the deployment in Vercel'}")
        sys.exit(1)
    summary(f"Ready: {url}")
    if not point_domains(dep, args.target, args.ref):
        sys.exit("vercel-deploy: a domain does not serve the new deployment (see above)")


def rollback(args):
    pid = env("VERCEL_PROJECT_ID")
    domains = domains_for("production", "")
    if not domains:
        sys.exit("vercel-deploy: the project has no production domain")
    live = serving(domains[0])
    if args.to:
        target = args.to.removeprefix("https://").split("/")[0]
        dep = call("GET", f"/v13/deployments/{target}")
    else:
        listed = call("GET", "/v6/deployments", query={"projectId": pid, "target": "production", "state": "READY", "limit": "20"})
        ready = sorted(listed.get("deployments", []), key=lambda d: d["created"], reverse=True)
        current = next((d for d in ready if d["uid"] == live), None)
        older = [d for d in ready if current and d["created"] < current["created"]]
        if not older:
            sys.exit(f"vercel-deploy: no ready production deployment before the live one ({live})")
        dep = call("GET", f"/v13/deployments/{older[0]['uid']}")
    if dep.get("target") != "production" or dep.get("readyState") != "READY":
        sys.exit(f"vercel-deploy: {dep.get('id')} is not a ready production deployment")
    if dep["id"] == live:
        sys.exit(f"vercel-deploy: {dep['id']} is already live")
    ref = (dep.get("meta") or {}).get("githubCommitSha", "")[:8]
    summary(f"### Rolling production back from `{live}` to `{dep['id']}` (commit `{ref}`)")
    call("POST", f"/v10/projects/{pid}/promote/{dep['id']}")
    if not point_domains(dep, "production", ""):
        sys.exit("vercel-deploy: a production domain does not serve the rolled-back deployment")
    summary("Rolled back. The next deploy moves production forward again.")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("deploy")
    d.add_argument("--target", choices=["staging", "production", "preview"], required=True)
    d.add_argument("--ref", required=True)
    d.add_argument("--sha", required=True)
    r = sub.add_parser("rollback")
    r.add_argument("--to", default="")
    args = ap.parse_args()
    deploy(args) if args.cmd == "deploy" else rollback(args)


if __name__ == "__main__":
    main()
