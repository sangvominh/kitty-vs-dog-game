import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

/**
 * Địa chỉ của game.
 * - Khi đã đưa game lên mạng: đặt EXPO_PUBLIC_GAME_URL trước khi build app.
 * - Khi phát triển: tự lấy IP của máy tính đang chạy Expo, nên chỉ cần chạy
 *   `npm run dev:phone` ở thư mục gốc và để điện thoại dùng chung Wi-Fi.
 */
function getGameUrl() {
  if (process.env.EXPO_PUBLIC_GAME_URL) return process.env.EXPO_PUBLIC_GAME_URL;

  const computer = Constants.expoConfig?.hostUri?.split(':')[0];
  return computer ? `http://${computer}:5173` : null;
}

const GAME_URL = getGameUrl();

export default function App() {
  const [failed, setFailed] = useState(!GAME_URL);
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar hidden />
        {failed ? (
          <View style={styles.message}>
            <Text style={styles.title}>Chưa mở được game</Text>
            <Text style={styles.text}>
              {GAME_URL
                ? `Không kết nối được tới ${GAME_URL}. Kiểm tra mạng rồi thử lại.`
                : 'App chưa có địa chỉ game (EXPO_PUBLIC_GAME_URL).'}
            </Text>
            {GAME_URL && (
              <Pressable style={styles.button} onPress={retry}>
                <Text style={styles.buttonText}>Thử lại</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <WebView
            key={attempt}
            source={{ uri: GAME_URL }}
            style={styles.webview}
            onError={() => setFailed(true)}
            // iOS và Android có thể đóng trang web khi thiếu bộ nhớ; mở lại thay vì để màn hình trắng
            onContentProcessDidTerminate={retry}
            onRenderProcessGone={retry}
            // Giữ màn hình đứng yên khi kéo cần điều khiển
            bounces={false}
            scrollEnabled={false}
            overScrollMode="never"
            setBuiltInZoomControls={false}
            textZoom={100}
            allowsBackForwardNavigationGestures={false}
            allowsLinkPreview={false}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1b1036' },
  webview: { flex: 1, backgroundColor: '#1b1036' },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { color: '#fff8ea', fontSize: 22, fontWeight: '800' },
  text: { color: '#fff8ea', fontSize: 16, textAlign: 'center' },
  button: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#dc2750',
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
