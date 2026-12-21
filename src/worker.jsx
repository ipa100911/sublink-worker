import { createApp } from './app/createApp.jsx';
import { createCloudflareRuntime } from './runtime/cloudflare.js';

let honoApp;

function getApp(env) {
    if (!honoApp) {
        const runtime = createCloudflareRuntime(env);
        honoApp = createApp(runtime);
    }
    return honoApp;
}

// Local patch (ipa100911 fork, 2026-12-21): token gate for sub.sg9.cc.cd.
// Token lives in the SUBLINK_TOKEN Worker Secret, never in the repo.
// NOTE: upstream-sync merges with -X theirs; if upstream ever rewrites
// this file, re-apply this gate after the merge.
function tokenOk(request, env) {
    const expected = env && env.SUBLINK_TOKEN;
    if (!expected) return false; // fail closed until the Secret is set
    const url = new URL(request.url);
    const given = url.searchParams.get('token') || '';
    if (given.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) {
        diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
    }
    return diff === 0;
}

export default {
    fetch(request, env, ctx) {
        if (!tokenOk(request, env)) {
            return new Response('Forbidden', { status: 403 });
        }
        const app = getApp(env);
        return app.fetch(request, env, ctx);
    }
};
