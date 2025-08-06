/**
 * AWS Amplify Configuration for DALScooter
 * 
 * This configuration connects the frontend to your AWS Cognito User Pool
 * and other AWS services. Update these values with your actual AWS resource IDs.
 */
const amplifyConfig = {
  Auth: {
    Cognito: {
      // REQUIRED - Amazon Cognito Region
      region: process.env.REACT_APP_AWS_REGION || 'us-east-1',

      // REQUIRED - Amazon Cognito User Pool ID
      userPoolId: process.env.REACT_APP_USER_POOL_ID || 'us-east-1_oGApOllJi',

      // REQUIRED - Amazon Cognito Web Client ID (26-char alphanumeric string)
      userPoolClientId: process.env.REACT_APP_USER_POOL_WEB_CLIENT_ID || '24ome5uj78pafdbfb0e0n1uuue',
      
      // Authentication flow type
      loginWith: {
        email: true
      }
    }
  }
};


export default amplifyConfig; 