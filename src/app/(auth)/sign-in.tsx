import { View, Text } from 'react-native'
import { Link } from 'expo-router'
const SignIn = () => {
  return (
    <View>
      <Text>Log In</Text>
      <Link href="/(auth)/sign-up">Create Account</Link>
    </View>
  )
}

export default SignIn