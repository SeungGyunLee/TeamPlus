import React, { useState } from 'react';
import { Linking, Platform } from 'react-native';
import { openApplication } from 'expo-intent-launcher';
import { Button, T } from './ui';

import { launchLibrary, LIBRARY_WEB } from '../domain/library';

export function LibraryLink() {
  const [message, setMessage] = useState('');
  const [opening, setOpening] = useState(false);
  const android = Platform.OS === 'android';
  async function openLibrary() {
    setOpening(true);
    setMessage('');
    try {
      await launchLibrary(android, openApplication, url => Linking.openURL(url));
    } catch {
      setMessage('연결할 수 없어요. 브라우저 설정을 확인하고 다시 시도해 주세요.');
    } finally {
      setOpening(false);
    }
  }
  function openUrl(url: string) {
    void Linking.openURL(url).catch(() => setMessage('링크를 열 수 없어요. 브라우저 연결을 확인해 주세요.'));
  }
  return <>
    <Button disabled={opening} onPress={openLibrary}>{android ? '중앙도서관 앱에서 예약하기' : '중앙도서관 공식 안내'}</Button>
    {android && <T muted size={13}>중앙도서관 앱에서 확인해요. 앱이 없으면 Google Play로 이동합니다.</T>}
    {message && <T muted accessibilityRole="alert">{message}</T>}
    {android && <Button variant="outline" onPress={() => openUrl(LIBRARY_WEB)}>중앙도서관 공식 안내</Button>}
  </>;
}
