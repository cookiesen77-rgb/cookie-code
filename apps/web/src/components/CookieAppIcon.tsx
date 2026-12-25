// The production icon, as GitHub shows the Cookie Code app, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/cookie-black-web-apple-touch-180.png";

export function CookieAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
