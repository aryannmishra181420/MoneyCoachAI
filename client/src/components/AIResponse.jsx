import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import FinancialSummary from './FinancialSummary'
import './AIResponse.css'

function AIResponse({ text, financialSummary }) {

    return (

        <div className="ai-markdown">

            {financialSummary && (

                <>

                    <FinancialSummary
                        summary={financialSummary}
                    />

                    <h3>AI-Generated Financial Insights</h3>

                    <p
                        style={{
                            fontSize: '12px',
                            color: '#94a3b8'
                        }}
                    >

                        AI-generated explanations may contain
                        mistakes. Refer to the recorded financial
                        summary above for backend-calculated figures.

                    </p>

                </>

            )}

            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                skipHtml={true}
                disallowedElements={['img']}
            >

                {text}

            </ReactMarkdown>

        </div>

    )

}

export default AIResponse