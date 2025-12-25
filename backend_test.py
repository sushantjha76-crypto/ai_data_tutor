import requests
import sys
import json
from datetime import datetime
import time

class StudyOSAPITester:
    def __init__(self, base_url="https://studyos-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    headers.pop('Content-Type', None)
                    response = requests.post(url, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                try:
                    error_detail = response.json().get('detail', 'Unknown error')
                    details += f", Error: {error_detail}"
                except:
                    details += f", Response: {response.text[:100]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_auth_flow(self):
        """Test complete authentication flow"""
        print("\n🔐 Testing Authentication Flow...")
        
        # Test signup
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "email": f"test_student_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test Student {timestamp}",
            "role": "student"
        }
        
        success, response = self.run_test(
            "Student Signup",
            "POST",
            "auth/signup",
            200,
            data=test_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
        
        # Test login
        login_data = {
            "email": test_user["email"],
            "password": test_user["password"]
        }
        
        success, response = self.run_test(
            "Student Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        # Test get current user
        self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        # Test teacher signup
        teacher_user = {
            "email": f"test_teacher_{timestamp}@example.com",
            "password": "TeacherPass123!",
            "name": f"Test Teacher {timestamp}",
            "role": "teacher",
            "school_id": "Test School"
        }
        
        self.run_test(
            "Teacher Signup",
            "POST",
            "auth/signup",
            200,
            data=teacher_user
        )

    def test_content_generation(self):
        """Test AI content generation"""
        print("\n🤖 Testing AI Content Generation...")
        
        if not self.token:
            print("❌ Skipping content generation - no auth token")
            return
        
        sample_content = """
        Photosynthesis is the process by which plants convert sunlight into energy.
        It occurs in the chloroplasts of plant cells and involves two main stages:
        the light-dependent reactions and the Calvin cycle.
        """
        
        content_types = [
            ("notes", {"content_text": sample_content, "content_type": "notes", "options": {"mode": "detailed"}}),
            ("quiz", {"content_text": sample_content, "content_type": "quiz"}),
            ("flashcards", {"content_text": sample_content, "content_type": "flashcards"}),
            ("swipes", {"content_text": sample_content, "content_type": "swipes"}),
            ("practice", {"content_text": sample_content, "content_type": "practice"})
        ]
        
        generated_content_ids = []
        
        for content_type, payload in content_types:
            print(f"   Generating {content_type}...")
            success, response = self.run_test(
                f"Generate {content_type.title()}",
                "POST",
                f"generate/{content_type}",
                200,
                data=payload
            )
            
            if success and 'id' in response:
                generated_content_ids.append(response['id'])
                print(f"   Generated {content_type} with ID: {response['id']}")
                # Add delay for AI generation
                time.sleep(2)
        
        return generated_content_ids

    def test_content_management(self, content_ids):
        """Test content management endpoints"""
        print("\n📚 Testing Content Management...")
        
        if not self.token:
            print("❌ Skipping content management - no auth token")
            return
        
        # Test get all user content
        self.run_test(
            "Get All User Content",
            "GET",
            "content",
            200
        )
        
        # Test get content by type
        self.run_test(
            "Get Notes Content",
            "GET",
            "content?content_type=notes",
            200
        )
        
        # Test get specific content
        if content_ids:
            content_id = content_ids[0]
            self.run_test(
                "Get Specific Content",
                "GET",
                f"content/{content_id}",
                200
            )
            
            # Test delete content
            self.run_test(
                "Delete Content",
                "DELETE",
                f"content/{content_id}",
                200
            )

    def test_upload_functionality(self):
        """Test file upload"""
        print("\n📤 Testing File Upload...")
        
        if not self.token:
            print("❌ Skipping upload test - no auth token")
            return
        
        # Create a test text file
        test_content = "This is a test file for upload functionality."
        files = {'file': ('test.txt', test_content, 'text/plain')}
        
        success, response = self.run_test(
            "File Upload",
            "POST",
            "upload",
            200,
            files=files
        )
        
        if success:
            print(f"   File uploaded with ID: {response.get('file_id', 'N/A')}")

    def test_teacher_functionality(self):
        """Test teacher-specific endpoints"""
        print("\n👨‍🏫 Testing Teacher Functionality...")
        
        # Create teacher account
        timestamp = datetime.now().strftime('%H%M%S')
        teacher_user = {
            "email": f"test_teacher_func_{timestamp}@example.com",
            "password": "TeacherPass123!",
            "name": f"Test Teacher Func {timestamp}",
            "role": "teacher"
        }
        
        success, response = self.run_test(
            "Teacher Account Creation",
            "POST",
            "auth/signup",
            200,
            data=teacher_user
        )
        
        if success and 'token' in response:
            teacher_token = response['token']
            original_token = self.token
            self.token = teacher_token
            
            # Test get teacher assignments
            self.run_test(
                "Get Teacher Assignments",
                "GET",
                "teacher/assignments",
                200
            )
            
            # Restore original token
            self.token = original_token

    def test_student_functionality(self):
        """Test student-specific endpoints"""
        print("\n👨‍🎓 Testing Student Functionality...")
        
        if not self.token:
            print("❌ Skipping student tests - no auth token")
            return
        
        # Test get assigned content
        self.run_test(
            "Get Assigned Content",
            "GET",
            "student/assigned",
            200
        )
        
        # Test get progress
        self.run_test(
            "Get Student Progress",
            "GET",
            "student/progress",
            200
        )

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting StudyOS API Testing...")
        print(f"Testing against: {self.base_url}")
        
        # Test authentication
        self.test_auth_flow()
        
        # Test file upload
        self.test_upload_functionality()
        
        # Test content generation
        content_ids = self.test_content_generation()
        
        # Test content management
        self.test_content_management(content_ids)
        
        # Test teacher functionality
        self.test_teacher_functionality()
        
        # Test student functionality
        self.test_student_functionality()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed / self.tests_run * 100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = StudyOSAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            "summary": {
                "total_tests": tester.tests_run,
                "passed_tests": tester.tests_passed,
                "failed_tests": tester.tests_run - tester.tests_passed,
                "success_rate": (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
            },
            "test_results": tester.test_results,
            "timestamp": datetime.now().isoformat()
        }, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())