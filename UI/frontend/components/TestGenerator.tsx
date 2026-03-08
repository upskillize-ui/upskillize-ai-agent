// components/TestGenerator.tsx
'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useState } from 'react'
import { useToast } from '@/components/ui/use-toast'

export function TestGenerator() {
  const [topic, setTopic] = useState('')
  const [count, setCount] = useState('5')
  const [difficulty, setDifficulty] = useState('medium')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const generateTest = async () => {
    setLoading(true)
    try {
      const response = await fetch('http://localhost:8000/api/generate-mcq', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_AGENT_SECRET_KEY}`
        },
        body: JSON.stringify({ topic, count: parseInt(count), difficulty })
      })
      
      const data = await response.json()
      toast({
        title: 'Success!',
        description: `Generated ${data.count} questions about ${topic}`,
      })
      // Handle the questions...
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to generate questions',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Generate Custom Test</CardTitle>
        <CardDescription>
          Create AI-powered questions from your Upskillize course materials
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="topic">Topic</Label>
          <Input
            id="topic"
            placeholder="e.g., banking fundamentals, product strategy"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="count">Number of Questions</Label>
            <Input
              id="count"
              type="number"
              min="1"
              max="20"
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="difficulty">Difficulty</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger>
                <SelectValue placeholder="Select difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button 
          onClick={generateTest} 
          disabled={loading || !topic}
          className="w-full"
        >
          {loading ? 'Generating...' : 'Generate Test'}
        </Button>
      </CardContent>
    </Card>
  )
}