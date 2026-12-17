export const LIBRARY_PACKAGE = 'idoit.slpck.kwangwoon';
export const LIBRARY_WEB = 'https://www.kw.ac.kr/ko/department/affiliated03.jsp';
const listing = 'details?id=' + LIBRARY_PACKAGE;

export async function launchLibrary(
  android: boolean,
  openApp: (packageName: string) => void,
  openUrl: (url: string) => Promise<unknown>,
) {
  if (!android) return openUrl(LIBRARY_WEB);
  try {
    openApp(LIBRARY_PACKAGE);
    return;
  } catch {
    // The device may not have the library app or a native Play Store.
    try {
      await openUrl('market://' + listing);
    } catch {
      await openUrl('https://play.google.com/store/apps/' + listing);
    }
  }
}
