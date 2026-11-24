
import { useState } from 'react'
import '../Styles/TechnicalSkills.css'

const skillCatalogue = [
  { id: 1, name: 'React', category: 'Frontend Development', icon: '⚛️' },
  { id: 2, name: 'Java', category: 'Programming', icon: '☕' },
  { id: 3, name: 'Python', category: 'Programming', icon: '🐍' },
  { id: 4, name: 'SQL', category: 'Database', icon: '🗄️' },
  { id: 5, name: 'HTML & CSS', category: 'Web Development', icon: '🌐' },
  { id: 6, name: 'Git', category: 'Tools', icon: '🔶' },
  { id: 7, name: 'JavaScript', category: 'Programming', icon: '🟨' },
  { id: 8, name: 'Node.js', category: 'Backend Development', icon: '🟢' },
]

function TechnicalSkills() {
  const [selectedSkills, setSelectedSkills] = useState([1, 2, 3])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [message, setMessage] = useState('')

  const categories = [
    'All Categories',
    ...new Set(skillCatalogue.map(skill => skill.category))
  ]

  const availableSkills = skillCatalogue.filter(skill => {
    const matchesSearch = skill.name.toLowerCase().includes(search.toLowerCase())
    const matchesCategory =
      category === 'All Categories' || skill.category === category

    return matchesSearch && matchesCategory
  })

  const addSkill = (skillId) => {
    if (selectedSkills.includes(skillId)) {
      setMessage('This skill is already in your profile.')
      return
    }

    setSelectedSkills(prev => [...prev, skillId])
    setMessage('Skill added successfully!')
  }

  const removeSkill = (skillId) => {
    setSelectedSkills(prev => prev.filter(id => id !== skillId))
    setMessage('Skill removed successfully!')
  }

  const mySkills = skillCatalogue.filter(skill =>
    selectedSkills.includes(skill.id)
  )

  return (
    <div className="technical-page">

      {/* Banner */}
      <section className="technical-banner">
        <div className="banner-content">
          <span className="banner-shield">✓</span>
          <div>
            <h1>Technical Skills</h1>
            <p>Manage the skills in your student profile</p>
            <small>Build, enhance and track your technical skills for a stronger career.</small>
          </div>
        </div>

        <div className="banner-tech">
          <span>💻</span>
          <span>⚛️</span>
          <span>🐍</span>
          <span>☕</span>
        </div>
      </section>

      {/* Available Skills */}
      <section className="skills-panel">

        <div className="section-heading">
          <div className="heading-title">
            <span>◆</span>
            <h2>Available Technical Skills</h2>
          </div>

          <div className="skill-filters">
            <input
              type="text"
              placeholder="Search skills..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              {categories.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {message && (
          <div className="skill-message">
            {message}
            <button onClick={() => setMessage('')}>×</button>
          </div>
        )}

        <div className="available-skills-grid">
          {availableSkills.map(skill => {
            const alreadyAdded = selectedSkills.includes(skill.id)

            return (
              <div className="available-skill-card" key={skill.id}>

                <div className="skill-icon">
                  {skill.icon}
                </div>

                <div className="skill-information">
                  <h3>{skill.name}</h3>
                  <span>{skill.category}</span>
                </div>

                <button
                  className={`add-skill-button ${
                    alreadyAdded ? 'added' : ''
                  }`}
                  onClick={() => addSkill(skill.id)}
                  disabled={alreadyAdded}
                >
                  {alreadyAdded ? '✓ Added' : '+ Add'}
                </button>

              </div>
            )
          })}
        </div>

        {availableSkills.length === 0 && (
          <p className="empty-message">
            No matching technical skills found.
          </p>
        )}

      </section>

      {/* Selected Skills */}
      <section className="selected-skills-panel">

        <div className="selected-heading">
          <div className="heading-title">
            <span>👥</span>
            <h2>My Selected Skills</h2>
          </div>

          <span className="matching-note">
            ⓘ These skills are used for internship matching and skill-gap analysis.
          </span>
        </div>

        <div className="selected-skills-list">

          {mySkills.map(skill => (
            <div className="selected-skill-item" key={skill.id}>

              <span className="selected-skill-icon">
                {skill.icon}
              </span>

              <strong>{skill.name}</strong>

              <button
                className="remove-skill-button"
                onClick={() => removeSkill(skill.id)}
                aria-label={`Remove ${skill.name}`}
                title={`Remove ${skill.name}`}
              >
                ×
              </button>

            </div>
          ))}

          {mySkills.length === 0 && (
            <p className="empty-message">
              You have not selected any technical skills yet.
            </p>
          )}

        </div>

        <div className="selected-count">
          Total selected skills: <strong>{mySkills.length}</strong>
        </div>

      </section>

    </div>
  )
}

export default TechnicalSkills
