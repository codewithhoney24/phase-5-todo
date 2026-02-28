import requests
import json

# Test Dapr pubsub functionality with Kafka
def test_dapr_pubsub():
    # Define the Dapr sidecar address
    dapr_base_url = "http://localhost:3500"
    
    # Define the pubsub component name (from your pubsub.yaml)
    pubsub_name = "todo-pubsub"
    
    # Define a test topic
    topic_name = "todo-events"
    
    # Create a test message
    message = {
        "orderId": "12345",
        "status": "created",
        "timestamp": "2026-02-13T16:00:00Z"
    }
    
    # Publish the message to the Kafka topic via Dapr
    url = f"{dapr_base_url}/v1.0/publish/{pubsub_name}/{topic_name}"
    
    headers = {
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.post(url, headers=headers, data=json.dumps(message))
        
        if response.status_code == 200:
            print(f"✅ Successfully published message to topic '{topic_name}' via Dapr!")
            print(f"Message: {json.dumps(message, indent=2)}")
        else:
            print(f"❌ Failed to publish message. Status code: {response.status_code}")
            print(f"Response: {response.text}")
            
    except Exception as e:
        print(f"❌ Error occurred while publishing message: {str(e)}")

if __name__ == "__main__":
    print("Testing Dapr Kafka Integration...")
    test_dapr_pubsub()