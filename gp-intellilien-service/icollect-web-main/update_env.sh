#!/bin/bash

# Usage: ./script.sh ICOLLECT_API_URL

# Assign the arguments to variables
ICOLLECT_API_URL=$1
ICOLLECT_KEYCLOAK_CLIENT_ID=$2
ICOLLECT_KEYCLOAK_URL=$3
ICOLLECT_KEYCLOAK_REALM=$4
ICOLLECT_KEYCLOAK_CLIENT_SECRET=$5

# Define the config file path
CONFIG_FILE="src/environment/environment.ts"

# Check if the correct number of arguments are provided
if [ "$#" -ne 5 ]; then
  echo "Usage: $0 ICOLLECT_API_URL ICOLLECT_KEYCLOAK_CLIENT_ID ICOLLECT_KEYCLOAK_URL ICOLLECT_KEYCLOAK_REALM ICOLLECT_KEYCLOAK_CLIENT_SECRET"
  exit 1
fi

# Replace the placeholders in the config file with the provided arguments
sed -i "s|{{ ICOLLECT_API_URL }}|$ICOLLECT_API_URL|g" $CONFIG_FILE
sed -i "s|{{ ICOLLECT_KEYCLOAK_CLIENT_ID }}|$ICOLLECT_KEYCLOAK_CLIENT_ID|g" $CONFIG_FILE
sed -i "s|{{ ICOLLECT_KEYCLOAK_URL }}|$ICOLLECT_KEYCLOAK_URL|g" $CONFIG_FILE
sed -i "s|{{ ICOLLECT_KEYCLOAK_REALM }}|$ICOLLECT_KEYCLOAK_REALM|g" $CONFIG_FILE
sed -i "s|{{ ICOLLECT_KEYCLOAK_CLIENT_SECRET }}|$ICOLLECT_KEYCLOAK_CLIENT_SECRET|g" $CONFIG_FILE

echo "Config file updated successfully."