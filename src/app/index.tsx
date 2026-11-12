
import { Text, View } from "react-native";
import { Link } from "expo-router";
export default function App() {
  return (
    <>
      <View className="flex-1 items-center justify-center bg-background gap-1">
        <Text className="text-xl font-bold text-success">
          Welcome to Nativewind!
        </Text>
        <Link href="/onboarding" className="p-4 bg-primary text-white rounded-md">
        Go to Onboarding
      </Link>
      <Link href="/(auth)/sign-in" className="p-4 bg-primary text-white rounded-md">
        Go to Sign In
      </Link>
      <Link href="/(auth)/sign-up" className="p-4 bg-primary text-white rounded-md">
        Go to Sign Up
      </Link>
      </View>
      
    </>
    
  );
}