(() => {
  const finish = () => {
    globalThis.__cookiePreviewComposition?.resolve();
    delete globalThis.__cookiePreviewComposition;
  };
  document.addEventListener(
    "compositionstart",
    () => {
      finish();
      globalThis.__cookiePreviewComposition = Promise.withResolvers();
    },
    true,
  );
  document.addEventListener("compositionend", finish, true);
  document.addEventListener("blur", finish, true);
})();
