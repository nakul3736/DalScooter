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
      region: process.env.REACT_APP_AWS_REGION,

      // REQUIRED - Amazon Cognito User Pool ID
      userPoolId: process.env.REACT_APP_USER_POOL_ID,

      // REQUIRED - Amazon Cognito Web Client ID (26-char alphanumeric string)
      userPoolClientId: process.env.REACT_APP_USER_POOL_WEB_CLIENT_ID,
      
      // Authentication flow type
      loginWith: {
        email: true
      }
    }
  }
};


export default amplifyConfig; 