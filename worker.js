// Pass-through worker: all traffic is served from the static build in dist/.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
