// painstitute.io without www: send every address to the same path on www.painstitute.io.
export default {
  fetch(request) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.port = "";
    url.hostname = "www.painstitute.io";
    return Response.redirect(url.href, 301);
  },
};
