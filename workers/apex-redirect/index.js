// painstitute.io without www goes to www.painstitute.io; plain http on www and nfujie goes to https. Path and query are kept.
const worker = {
  fetch(request) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.port = "";
    if (url.hostname === "painstitute.io") url.hostname = "www.painstitute.io";
    return Response.redirect(url.href, 301);
  },
};
export default worker;
