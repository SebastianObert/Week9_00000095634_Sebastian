import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as MediaLibrary from "expo-media-library";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function Index() {
  const [image, setImage] = useState<string | null>(null);
  const [imageAspect, setImageAspect] = useState<number | null>(null);
  const [webStream, setWebStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isWeb = Platform.OS === "web";

  useEffect(() => {
    if (videoRef.current && webStream) {
      videoRef.current.srcObject = webStream;
    }

    return () => {
      webStream?.getTracks().forEach((track) => track.stop());
    };
  }, [webStream]);

  const stopWebStream = () => {
    webStream?.getTracks().forEach((track) => track.stop());
    setWebStream(null);
  };

  const setImageWithSize = (uri: string) => {
    setImage(uri);
    Image.getSize(
      uri,
      (width, height) => {
        if (width > 0 && height > 0) {
          setImageAspect(width / height);
        } else {
          setImageAspect(null);
        }
      },
      () => setImageAspect(null),
    );
  };

  const clearSelection = () => {
    setImage(null);
    setImageAspect(null);
    stopWebStream();
  };

  // FUNGSI 1: BUKA KAMERA
  const openCamera = async () => {
    if (isWeb) {
      if (!navigator?.mediaDevices?.getUserMedia) {
        Alert.alert("Oops!", "Browser ini tidak mendukung akses kamera.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });
        setWebStream(stream);
      } catch (error) {
        console.error(error);
        Alert.alert("Oops!", "Gagal mengakses kamera di browser.");
      }

      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Oops!", "Izin akses kamera dibutuhkan!");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      setImageWithSize(result.assets[0].uri);
    }
  };

  const captureWebPhoto = () => {
    if (!videoRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const context = canvas.getContext("2d");
    if (!context) {
      Alert.alert("Gagal", "Tidak bisa memproses gambar dari kamera.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setImageWithSize(dataUrl);
    stopWebStream();
  };

  // FUNGSI 2: BUKA GALERI
  const openGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Oops!", "Izin akses galeri dibutuhkan!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      setImageWithSize(result.assets[0].uri);
    }
  };

  // FUNGSI 3: SIMPAN GAMBAR KE GALERI (TUGAS MINGGU 9)
  const saveImage = async () => {
    if (!image) {
      Alert.alert("Halo!", "Pilih atau foto gambar dulu sebelum disimpan ya.");
      return;
    }

    try {
      // 1. Minta izin untuk menyimpan ke galeri
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Oops!",
          "Yuna butuh izin untuk menyimpan gambar ke galeri kamu.",
        );
        return;
      }

      // 2. Ambil nama file dari URI gambar saat ini
      const filename = image.split("/").pop() ?? `image-${Date.now()}.jpg`;
      const documentDir = FileSystem.documentDirectory;

      if (!documentDir) {
        Alert.alert("Gagal", "Folder dokumen tidak tersedia di perangkat ini.");
        return;
      }

      // 3. Buat path baru menggunakan expo-file-system (Sesuai instruksi tugas)
      const newPath = documentDir + filename;

      // 4. Copy file gambar ke directory aplikasi kita terlebih dahulu
      await FileSystem.copyAsync({
        from: image,
        to: newPath,
      });

      // 5. Simpan file yang sudah di-copy ke galeri HP
      await MediaLibrary.saveToLibraryAsync(newPath);

      Alert.alert("Sukses! 🎉", "Gambar berhasil disimpan ke galeri kamu!");
    } catch (error) {
      console.error(error);
      Alert.alert("Gagal", "Duh, ada error saat menyimpan gambar.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.text}>Sebastian Obert - 00000095634</Text>

      <View style={styles.buttonContainer}>
        <Button title="OPEN CAMERA" onPress={openCamera} />
      </View>

      <View style={styles.buttonContainer}>
        <Button title="OPEN GALLERY" onPress={openGallery} />
      </View>

      {/* Tombol SAVE IMAGE hanya muncul kalau ada gambar yang dipilih */}
      {image && (
        <View style={styles.buttonContainer}>
          <Button title="SAVE IMAGE" onPress={saveImage} color="#28a745" />
        </View>
      )}

      {(image || webStream) && (
        <View style={styles.buttonContainer}>
          <Button title="CANCEL" onPress={clearSelection} color="#dc3545" />
        </View>
      )}

      {isWeb && webStream && (
        <View style={styles.webCameraContainer}>
          <video ref={videoRef} autoPlay playsInline style={styles.webVideo} />
          <View style={styles.buttonContainer}>
            <Button title="CAPTURE" onPress={captureWebPhoto} color="#0d6efd" />
          </View>
        </View>
      )}

      {image && (
        <Image
          source={{ uri: image }}
          style={[
            styles.image,
            imageAspect ? { aspectRatio: imageAspect } : null,
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
  },
  text: {
    marginBottom: 20,
    fontSize: 16,
    fontWeight: "bold",
  },
  buttonContainer: {
    marginVertical: 5,
    width: 200,
  },
  image: {
    width: "90%",
    maxWidth: 360,
    marginTop: 20,
    borderRadius: 10,
    resizeMode: "cover",
  },
  webCameraContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  webVideo: {
    width: "90%",
    maxWidth: 360,
    aspectRatio: 4 / 3,
    borderRadius: 10,
    backgroundColor: "#000",
  },
});
