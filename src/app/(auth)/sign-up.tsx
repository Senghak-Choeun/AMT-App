import { View, Text } from 'react-native'
import { Link } from 'expo-router'
const SignUp = () => {
  return (
    <View>
      <Text>Create Account</Text>
      <Link href="/(auth)/sign-in">Log In </Link>
    </View>
  )
}

export default SignUp